export interface RadioStation {
  id: string;
  name: string;
  url: string;
  logo: string;
  description: string;
}

export const GEORGIAN_RADIO_STATIONS: RadioStation[] = [
  {
    id: 'gpb_1',
    name: 'GPB Radio 1 (საზ. მაუწყებელი - რადიო 1)',
    url: 'https://tv.cdn.xsg.ge/gpb-radio1/tracks-a1/index.m3u8',
    logo: 'https://1tv.ge/assets/images/logo.svg',
    description: 'FM 88.5'
  },
  {
    id: 'tanamgzavri',
    name: 'Radio Tanamgzavri (რადიო თანამგზავრი)',
    url: 'https://radio.cdn.xsg.ge/fm-tanamgzavri-92.3/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/8/43928.png',
    description: 'FM 92.3'
  },
  {
    id: 'qartuli_vinili',
    name: 'Qartuli Vinili (ქართული ვინილი)',
    url: 'https://radio.cdn.xsg.ge/fm-qartuli-vinili-93.1/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/83612.png',
    description: 'FM 93.1'
  },
  {
    id: 'radio_tbilisi',
    name: 'Radio Tbilisi (რადიო თბილისი)',
    url: 'https://radio.cdn.xsg.ge/fm-tbilisi-93.5/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/4/43904.png',
    description: 'FM 93.5'
  },
  {
    id: 'radio_batumi',
    name: 'Radio Batumi (რადიო ბათუმი)',
    url: 'https://tv.cdn.xsg.ge/radiobatumi/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-batumi.jpg',
    description: 'FM 93.7'
  },
  {
    id: 'starfm',
    name: 'Star FM (სთარ ფმ)',
    url: 'https://tv.cdn.xsg.ge/starfm/tracks-a1/index.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/star-fm.jpg',
    description: 'FM 93.9'
  },
  {
    id: 'gipa',
    name: 'Radio GIPA (ჯიპა)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/gipa/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-gipa.jpg',
    description: 'FM 94.3'
  },
  {
    id: 'maestro',
    name: 'Radio Maestro (მაესტრო)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/maestro/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-maestro.jpg',
    description: 'FM 94.7'
  },
  {
    id: 'avtoradio',
    name: 'AutoRadio (ავტორადიო)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/avtoradio/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/avtoradio.jpg',
    description: 'FM 95.1'
  },
  {
    id: 'commersant',
    name: 'Radio Commersant (კომერსანტი)',
    url: 'https://radio.cdn.xsg.ge/fm-commersant-95.5/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-commersant.jpg',
    description: 'FM 95.5'
  },
  {
    id: 'muza',
    name: 'Radio Muza (რადიო მუზა)',
    url: 'https://radio.cdn.xsg.ge/fm-muza-95.9/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/0/43920.png',
    description: 'FM 95.9'
  },
  {
    id: 'jako',
    name: 'Jako FM (ჯაკო ფმ)',
    url: 'https://radio.cdn.xsg.ge/fm-jako-96.3/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/jako-fm.jpg',
    description: 'FM 96.3'
  },
  {
    id: 'ardaidardo',
    name: 'Ar Daidardo (არ დაიდარდო)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/ardaidardo/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/ar-daidardo.jpg',
    description: 'FM 96.7'
  },
  {
    id: 'dardimandi',
    name: 'Dardi Mandi (დარდი მანდი)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/dardimandi/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-dardimandi.jpg',
    description: 'FM 97.1'
  },
  {
    id: 'jazz',
    name: 'Jazz FM (ჯაზ ფმ)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/jazzradio/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-jazz.jpg',
    description: 'FM 97.5'
  },
  {
    id: 'shokoladi',
    name: 'Radio Shokoladi (შოკოლადი)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/shokoladi/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-shokoladi.jpg',
    description: 'FM 98.5'
  },
  {
    id: 'voice_of_abkhazia',
    name: 'Voice of Abkhazia (აფხაზეთის ხმა)',
    url: 'https://radio.cdn.xsg.ge/fm-abkhazetis-khma-98.9/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/golos-abhazii.jpg',
    description: 'FM 98.9'
  },
  {
    id: 'folk_radio',
    name: 'Folk Radio (ფოლკ რადიო)',
    url: 'https://radio.cdn.xsg.ge/fm-folk-radio-99.3/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/4/43924.png',
    description: 'FM 99.3'
  },
  {
    id: 'medfm',
    name: 'Med FM (მედ ფმ)',
    url: 'https://radio.cdn.xsg.ge/fm-med-100.3/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/0/43930.png',
    description: 'FM 100.3'
  },
  {
    id: 'radio_kalaki',
    name: 'Radio Kalaki (რადიო ქალაქი)',
    url: 'https://tv.cdn.xsg.ge/radiokalaki/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-kalaki.jpg',
    description: 'FM 101.9'
  },
  {
    id: 'gpb_pirveli',
    name: 'Pirveli Radio (პირველი რადიო)',
    url: 'https://tv.cdn.xsg.ge/gpb-radio2/tracks-a1/index.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/pirveli-radio.jpg',
    description: 'FM 102.4'
  },
  {
    id: 'hereti',
    name: 'Radio Hereti (რადიო ჰერეთი)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/hereti/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-hereti.jpg',
    description: 'FM 102.8'
  },
  {
    id: 'fortunaplus',
    name: 'Fortuna Plus (ფორტუნა პლუს)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/fortunaplus/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/fortuna-plus.jpg',
    description: 'FM 103.4'
  },
  {
    id: 'apsua',
    name: 'Apsua Radio (აფსუა რადიო)',
    url: 'https://radio.cdn.xsg.ge/fm-apsua-103.7/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/7/43937.png',
    description: 'FM 103.7'
  },
  {
    id: 'palitra',
    name: 'Radio Palitra (რადიო პალიტრა)',
    url: 'https://radiostream.palitra.ge/stream.mp3',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-palitra.jpg',
    description: 'FM 103.9'
  },
  {
    id: 'positive',
    name: 'Radio Positive (რადიო პოზიტივი)',
    url: 'https://stream.radiojar.com/sr4vzamzfnruv',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-pozitiv.jpg',
    description: 'FM 104.3'
  },
  {
    id: 'ajara',
    name: 'Radio Ajara (აჭარის რადიო)',
    url: 'https://tv.cdn.xsg.ge/radioajara/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-adzharia.jpg',
    description: 'FM 104.5'
  },
  {
    id: 'imedi',
    name: 'Radio Imedi (რადიო იმედი)',
    url: 'https://tv.cdn.xsg.ge/radioimedi/stream01/shoutcast',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-imedi.jpg',
    description: 'FM 105.9'
  },
  {
    id: 'fortune',
    name: 'Radio Fortune (ფორტუნა)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/fortuna/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-fortuna.jpg',
    description: 'FM 106.9'
  },
  {
    id: 'green_wave',
    name: 'Green Wave (მწვანე ტალღა)',
    url: 'https://tv.cdn.xsg.ge/greenwave/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-zelyonaya-volna.jpg',
    description: 'FM 107.4'
  },
  {
    id: 'radio_soma',
    name: 'Radio Soma / Dzveli Kalaki',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/soma/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-soma.jpg',
    description: 'FM 107.9'
  }
];

